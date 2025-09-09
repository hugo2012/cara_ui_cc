sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"../modules/Base",
	"../modules/DataTracking",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/MessageBox",
	"sap/ui/core/Fragment",
	"sap/ui/export/Spreadsheet"
], function (Controller, Base, DataTracking, JSONModel, Filter, FilterOperator, MessageBox, Fragment, Spreadsheet) {
	"use strict";
	
	
    // The oDataModel will be use for this controller
    let _oODataModel = null;
    // JSONModel will be bind to container instead of use global model
    let _oContainer = null;
    let _oDisplayModel = null;
    let _oSelectedQuestion = null;

    // Remember: 'this' is always refer to View.controller.js
	return {
        onViewAttachmentBtnPress: function (oEvent){
            let that = this;
            // map from question payload to attachment payload
            let oQuestion =  this.questionTable.tableRowData2Payload.call(this, oEvent.getSource().getBindingContext("dataModel").getObject());
            let oButton = oEvent.getSource();
            let oView = that.getView();

            // create popover
            if (!that._pQuestAttachmentPopover) {
                that._pQuestAttachmentPopover = Fragment.load({
                    id: oView.getId(),
                    name: "com.bosch.rbf0.cara.configcatalogue.view.questionRepo.QuestionAttachmentPopover",
                    controller: that
                }).then(function(oPopover) {
                    oView.addDependent(oPopover);
                    return oPopover;
                });
            }

            that._pQuestAttachmentPopover.then(function(oPopover) {
                oPopover.openBy(oButton);
                that.questionAttachment.init.call(that, oQuestion, oPopover);
            });
        },

        // Start of methods added by Nivedita
		handleQuesTblAttchUploadBtnPress (oEvent){
            let that = this;
            // map from question payload to attachment payload
            let oQuestion =  this.questionTable.tableRowData2Payload.call(this, oEvent.getSource().getBindingContext("dataModel").getObject());
            // Load dialog
            if (!that._oAttachmentDialog) {
                that._oAttachmentDialog = Fragment.load({
                    id: that.getView().getId(),
                    name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.MaintQuesFileUploadDialog",
                    controller: that
                }).then(function (oDialog) {
                    that.getView().addDependent(oDialog);
                    return oDialog;
                });
            } 

            // Handle after dialog is loaded
            that._oAttachmentDialog.then((oDialog)=> {
                oDialog.open();

                this.questionAttachment.init.call(that, oQuestion, oDialog);
            })
		},


        init: function (oQuestion, oContainer){
            _oSelectedQuestion = oQuestion;
            _oODataModel = this.getOwnerComponent().getModel("QuestionMaster");
            _oDisplayModel = new JSONModel({ attachments: []});
            _oContainer = oContainer;
            _oContainer.setModel(_oDisplayModel, "displayModel");

            this.questionAttachment.refresh.call(this);
        },

        saveAttachment: function (){
        	let that = this;
            let aSavePromise = [];

			// Save explanation changes
            if (_oODataModel && _oODataModel.hasPendingChanges()){
				// Save attachment
				let mPendingChange = _oODataModel.getPendingChanges();
				for (let [sKey] of Object.entries(mPendingChange)){

					// Try to build payloed
					let oNewPayload = _oODataModel.getProperty(`/${sKey}`);
					let sNewKey = _oODataModel.createKey("qmas_attachSet", oNewPayload);

					// If new record is created, save it to backend
					// If a record is changed, delete it to backend
					if (!_oODataModel.getContext("/" + sKey).created()){
						aSavePromise.push(that.getService().deleteAttachmentMaintQues(sNewKey));
					} else {
						aSavePromise.push(that.getService().createAttachmentMaintQues(oNewPayload));
					}

				}
			}

            return Promise.all(aSavePromise);
        },

        updateDraftAttachmentWithQuestionInfo({Version, Quescounter}){
        	if (!_oODataModel || !_oODataModel.hasPendingChanges()){
                return;
            }

            let mPendingChange = _oODataModel.getPendingChanges();
            for (let [sKey] of Object.entries(mPendingChange)){
                // This attachment is draft
                if (_oODataModel.getContext(`/${sKey}`).created()){
                    _oODataModel.setProperty(`/${sKey}/Version`, Version);
                    _oODataModel.setProperty(`/${sKey}/Quescounter`, Quescounter);
                }
            }
        },
        
		discardDraft: function (){
			if (_oODataModel){
	            _oODataModel.resetChanges();
			}
        },

        refresh: function(){
            this.questionAttachment.discardDraft();
            _oDisplayModel.setProperty("/isBusy", true);

            let { L3vOccId, L3OccId, L2OccId, Quescounter } = _oSelectedQuestion;
            this.getService().fetchAttachmentMaintQues(L3vOccId, L3OccId, L2OccId, Quescounter)
                .then((aAttachment)=>{
                    _oDisplayModel.setProperty("/attachments", aAttachment);
                })
                .finally(() => {
                    _oDisplayModel.setProperty("/isBusy", false);
                });
        },

        onAddAttachmentButtonPress(oEvent){
			let oFile = this.byId("idFileUploaderViewMaintQues").getController().getFileBlob();			
			let sFileName = oFile.name;
			let sFileType = oFile.type;

			let oContext = _oODataModel.createEntry("qmas_attachSet", {
				properties: {
                    ... _oSelectedQuestion,
					Filename: sFileName,
					Mimetype: sFileType,
					fileBlob: oFile
				}
			});

			let oItems = this.byId("uploadedFileListMaintQues").getBinding("items");
			let sPath = oItems.getPath();
			let oModel = oItems.getModel();
			let aData = oModel.getProperty(sPath);
			aData.push({
				... oContext.getObject(),
				record: oContext
			});
			
			oModel.setProperty(sPath, aData);
		},
        
		onDeleteAttachmentBtnPress(oEvent){
			let oData = oEvent.getParameter("listItem").getBindingContext("displayModel").getObject();
			if (oData.record){ // This is temporary data directly delete it
				_oODataModel.deleteCreatedEntry(oData.record);
			} else {
				// Flag delete file name by change filename to empty, oldfile to filename
				let sKey = "/" + _oODataModel.createKey("qmas_attachSet", oData);
				let sFileName = _oODataModel.getProperty(sKey + "/Filename");
				_oODataModel.setProperty(sKey + "/Oldfilename", sFileName);
				_oODataModel.setProperty(sKey + "/Filename", "");
			}

			// Remove the entry from current view
			let aAttachment = _oDisplayModel.getProperty("/attachments");
			let iDeleteIndex = aAttachment.findIndex((aAttachment) => aAttachment === oData);
			if (iDeleteIndex != -1){
				aAttachment.splice(iDeleteIndex, 1);
				_oDisplayModel.setProperty("/attachments", aAttachment);
			}
		},

        onCloseBtnPress: function (){
            this.byId("MaintQuesFileUploadDialogId").close();
        }
	}
   

});