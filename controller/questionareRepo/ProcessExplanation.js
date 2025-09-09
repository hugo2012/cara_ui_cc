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
	
	
	// This control will be reuse for dialog also
	return class ProcessExplanationController {
		constructor(){

		}

		onSaveBtnPress(oEvent) {
			let aSavePromise = [];
			
			//sap.ui.core.BusyIndicator.show();
			
			/*let sLinksVal = this.oController.getView().getModel("ExplLinkModel").getProperty("/LinkInpVal");
			let aLinks = sLinksVal.split(";");*/
			let aExplLinksList = this.oController.getView().getModel("DisplayLinksModel").getProperty("/DisplayLinksList");
			aSavePromise.push(this.oController.getService().saveExplnLinks(aExplLinksList, this.oSelectedProcess));
			let oDeleteLinksModel = this.oController.getView().getModel("DeleteLinksModel"), 
				aDeleteLinks = oDeleteLinksModel.getProperty("/DeleteLinksList");
			if(aDeleteLinks.length > 0){
				aSavePromise.push(this.oController.getService().deleteExplLinks(aDeleteLinks));
			}
				
			// Save explanation changes
			if (this.oQuestionModel.hasPendingChanges()){
				aSavePromise.push(new Promise( function(resolve, reject){
					this.oQuestionModel.submitChanges({
						success:function(oData){
							
							let oError = null;
							for (let oBatchRes of oData.__batchResponses){
								if (oBatchRes?.response?.statusCode && !["200", "204"].includes(oBatchRes?.response?.statusCode)){
									oError = {
										responseText: oBatchRes?.response?.body
									}
								}
							}
		
							if (!oError){
								resolve(oData);
							} else {
								reject(oError);
							}
						}.bind(this),
						error: function (oError){
							reject(oError);
						}
					});
				}.bind(this)));
			}
			
			
			if (this.oExplanationModel.hasPendingChanges()){
				// Save attachment
				let mPendingChange = this.oExplanationModel.getPendingChanges();
				for (let [sKey] of Object.entries(mPendingChange)){

					// Try to build payloed
					let oNewPayload = this.oExplanationModel.getProperty(`/${sKey}`);
					let sNewKey = this.oExplanationModel.createKey("process_explSet", oNewPayload);

					// If new record is created, save it to backend
					// If a record is changed, delete it to backend
					if (!this.oExplanationModel.getContext("/" + sKey).created()){
						aSavePromise.push(this.oController.getService().deleteExplanationAttachment(sNewKey));
					} else {
						aSavePromise.push(this.oController.getService().createExplanationAttachment(oNewPayload));
					}

				}
			}
			Promise.allSettled(aSavePromise).then((aResult) => {
				let aErrorMessage = [];
				aResult.forEach((oResult) => {
					if (oResult?.value?.error) {
						aErrorMessage.push(
							that.getService().getErrorMessage(oResult.value.error) || 'Unknown error');
					}
				});
				if (aErrorMessage.length) {
					that.showMultileLineErrorMessageBox("Save records fail", aErrorMessage);
				} else {
					MessageBox.success("Save records success");
				}
				//sap.ui.core.BusyIndicator.hide();
			}).finally(function (){
				this.oExplanationModel.resetChanges();
				this.refresh(); 
				this.oFileUploader.getController().getView().byId("idFileUpload").clear();
				this.oFileUploader.getController().clearFileNameAfterSave();
				this.oController.fillLevelTable();
				//sap.ui.core.BusyIndicator.hide();
			}.bind(this))
		}
		
		onLinkInpChange(oEvent){
			/*let linkVal = oEvent.getSource().getValue();
			if(linkVal !== ""){
				oEvent.getSource().setValue(linkVal+";");
				this.oController.getView().getModel("ExplLinkModel").setProperty("/LinkInpVal", linkVal+";");
			}
			else{
				oEvent.getSource().setValue(linkVal);
				this.oController.getView().getModel("ExplLinkModel").setProperty("/LinkInpVal", linkVal);
			}*/
			let linkVal = oEvent.getSource().getValue(), 
				urlPattern = new RegExp('^(https?:\\/\\/)?'+ // validate protocol
			        '((([a-z\\d]([a-z\\d-]*[a-z\\d])*)\\.)+[a-z]{2,}|'+ // validate domain name
			        '((\\d{1,3}\\.){3}\\d{1,3}))'+ // validate OR ip (v4) address
			        '(\\:\\d+)?(\\/[-a-z\\d%_.~+]*)*'+ // validate port and path
			        '(\\?[;&a-z\\d%_.~+=-]*)?'+ // validate query string
			        '(\\#[-a-z\\d_]*)?$','i'); // validate fragment locator
			
			if(linkVal !== ""){
				try {
					new URL(linkVal);
					//let isLinkValid = urlPattern.test(linkVal);
					sap.m.MessageToast.show("URL is Valid!");
					this.oContainer.getModel("displayModel").setProperty("/linkInpEditEnblFlag", false);
					this.oContainer.getModel("displayModel").setProperty("/linkAddBtnEnblFlag", true);
					this.oContainer.getModel("displayModel").setProperty("/linkRemoveBtnEnblFlag", true);
				 } 
				catch (err) {
					sap.m.MessageToast.show("URL is Invalid!");
					this.oContainer.getModel("displayModel").setProperty("/linkInpEditEnblFlag", true);
					this.oContainer.getModel("displayModel").setProperty("/linkAddBtnEnblFlag", false);
					this.oContainer.getModel("displayModel").setProperty("/linkRemoveBtnEnblFlag", false);
				 }
			}
		} 
		
		handleExplLinkAddBtnPress(){
			let oDisplayLinksModel = this.oController.getView().getModel("DisplayLinksModel"), 
				aDisplayLinks = oDisplayLinksModel.getProperty("/DisplayLinksList"), 
				sLinkDescr = this.oContainer.getModel("displayModel").getProperty("/linkDescrDefaultVal"), 
				sLinkUrl = this.oContainer.getModel("displayModel").getProperty("/linkInpDefaultVal");
			if(!aDisplayLinks.find(item => item.Link === sLinkUrl)){
				aDisplayLinks.push({
					"Description": sLinkDescr,
					"Link": sLinkUrl,
					"Dest": "json"
				});
				oDisplayLinksModel.setProperty("/DisplayLinksList", aDisplayLinks);
				this.handleExplLinkRemoveBtnPress();
			}
			else{
				sap.m.MessageToast.show("URL already exists!");
				this.oContainer.getModel("displayModel").setProperty("/linkInpEditEnblFlag", true);
			}
		} 
		
		handleExplLinkRemoveBtnPress(){
			this.oContainer.getModel("displayModel").setProperty("/linkAddBtnEnblFlag", false);
			this.oContainer.getModel("displayModel").setProperty("/linkRemoveBtnEnblFlag", false);
			this.oContainer.getModel("displayModel").setProperty("/linkInpEditEnblFlag", true);
			this.oContainer.getModel("displayModel").setProperty("/linkInpDefaultVal", "");
			this.oContainer.getModel("displayModel").setProperty("/linkDescrDefaultVal", "");
		} 
		
		handleDispLinksDelete(oEvent){
			let oDispLinksList = oEvent.getSource(), oItem = oEvent.getParameter("listItem"), 
				sPath = oItem.getBindingContext("DisplayLinksModel").getPath(), 
				oDisplayLinksModel = this.oController.getView().getModel("DisplayLinksModel"), 
				aDisplayLinksList = oDisplayLinksModel.getProperty("/DisplayLinksList"), 
				aPathParts = sPath.split("/"), index = aPathParts[aPathParts.length-1], 
				sSelObjDest = oDisplayLinksModel.getProperty(sPath).Dest, 
				oDeleteLinksModel = this.oController.getView().getModel("DeleteLinksModel"), 
				aDeleteLinks = [], that = this;
			//if(sSelObjDest === "json"){
				aDisplayLinksList.splice(index, 1);
				oDisplayLinksModel.setProperty("/DisplayLinksList", aDisplayLinksList);
			//}
			//else{
				aDeleteLinks.push({
					"ProcessOccId": that.oSelectedProcess.OccId, 
					"LevelId": that.oSelectedProcess.LevelId,
					//"Description": oDisplayLinksModel.getProperty(sPath).Description,
					//"Link": oDisplayLinksModel.getProperty(sPath).Link,
					"Rowno": ""+index
				});
				oDeleteLinksModel.setProperty("/DeleteLinksList", aDeleteLinks);
			//}
		}
		

		onAddAttachmentButtonPress(oEvent){
			let oFile = this.oFileUploader.getController().getFileBlob();			
			let sFileName = oFile.name;
			let sFileType = oFile.type;

			let oContext = this.oExplanationModel.createEntry("process_explSet", {
				properties: {
					Occid: this.oSelectedProcess.OccId,
					LevelId: this.oSelectedProcess.LevelId,
					Filename: sFileName,
					Mimetype: sFileType,
					fileBlob: oFile
				}
			});

			let oItems = this.oAttachmentList.getBinding("items");
			let sPath = oItems.getPath();
			let oModel = oItems.getModel();
			let aData = oModel.getProperty(sPath);
			aData.push({
				... oContext.getObject(),
				record: oContext
			});
			
			oModel.setProperty(sPath, aData);
		}

		onDeleteAttachmentBtnPress(oEvent){
			let oData = oEvent.getParameter("listItem").getBindingContext("displayModel").getObject();
			if (oData.record){ // This is temporary data directly delete it
				this.oExplanationModel.deleteCreatedEntry(oData.record);
			} else {
				// Flag delete file name by change filename to empty, oldfile to filename
				let sKey = "/" + this.oExplanationModel.createKey("process_explSet", oData);
				let sFileName = this.oExplanationModel.getProperty(sKey + "/Filename");
				this.oExplanationModel.setProperty(sKey + "/Oldfilename", sFileName);
				this.oExplanationModel.setProperty(sKey + "/Filename", "");
			}

			// Remove the entry from current view
			let aAttachment = this.oContainer.getModel("displayModel").getProperty("/attachments");
			let iDeleteIndex = aAttachment.findIndex((aAttachment) => aAttachment === oData);
			if (iDeleteIndex != -1){
				aAttachment.splice(iDeleteIndex, 1);
				this.oContainer.getModel("displayModel").setProperty("/attachments", aAttachment);
			}
		}

		onDeleteBtnPress(){
			let sPath = this.oContainer.getBindingContext().getPath();
			this.oQuestionModel.remove(sPath, {
				success: function (){
					MessageBox.success("Delete explaination sucess");
				},
				error: function (){
					MessageBox.error("Error while trying to delete");
				}
			})
		}

		// Multiple fragment will be possible, need to pass fragment id
        initProcessExplanation(oController,  sFragmentId, oProcess, sMode){
			this.oController = oController;
			this.oContainer = this.oController.byId(this.oController.createId(`${sFragmentId}--idExplanationForm`));
			this.oAttachmentList = this.oController.byId(this.oController.createId(`${sFragmentId}--idUploadedFileList`));
			this.oFileUploader = this.oController.byId(this.oController.createId(`${sFragmentId}--idFileUploaderView`));
			this.oContainer.setModel(new JSONModel({
				mode: sMode
			}), "displayModel");
			this.oQuestionModel = this.oController.getOwnerComponent().getModel("QuestionMaster");
			this.oExplanationModel = this.oController.getOwnerComponent().getModel("Explanation");
			this.oQuestionModel.resetChanges();

			this.oSelectedProcess = oProcess;
			this.refresh();
			
			let oLinkModel = new JSONModel({"LinkInpVal": ""}), oListOfLinksModel = new JSONModel({"LinksList": []}), 
				oDisplayLinksModel = new JSONModel({"DisplayLinksList": []}), 
				oDeleteLinksModel = new JSONModel({"DeleteLinksList": []});
			this.oController.getView().setModel(oLinkModel, "ExplLinkModel");
			this.oController.getView().setModel(oListOfLinksModel, "ListOfLinksModel");
			this.oController.getView().setModel(oDisplayLinksModel, "DisplayLinksModel");
			this.oController.getView().setModel(oDeleteLinksModel, "DeleteLinksModel");
			this.oController.getView().getModel("ListOfLinksModel").setProperty("/LinksListString", "");
			this.oContainer.getModel("displayModel").setProperty("/linkAddBtnEnblFlag", false);
			this.oContainer.getModel("displayModel").setProperty("/linkRemoveBtnEnblFlag", false);
			this.oContainer.getModel("displayModel").setProperty("/linkInpEditEnblFlag", true);
			this.oContainer.getModel("displayModel").setProperty("/linkInpDefaultVal", "");
			this.oContainer.getModel("displayModel").setProperty("/linkDescrDefaultVal", "");
        }

        refresh (){
			// Process explanation
			this.oContainer.getModel("displayModel").setProperty("/explanationBusy", true);
			this.oContainer.getModel("displayModel").setProperty("/attachmentBusy", true);
			this.oContainer.getModel("displayModel").setProperty("/linkBusy", true);
			this.oController.getService().getAllProcessExlanation(this.oSelectedProcess.OccId, this.oSelectedProcess.LevelId).then(
				(aData) => {
					let sKey = "/" + this.oQuestionModel.createKey("process_explSet", {
						ProcessOccId: this.oSelectedProcess.OccId,
						...this.oSelectedProcess
					});

					if (this.oQuestionModel.getProperty(sKey)){
						// Exist bind to form
						this.oContainer.setModel(this.oQuestionModel);
						this.oContainer.bindElement(sKey);
					} else {
						// Create new context and bind to form
						let oContext = this.oQuestionModel.createEntry("process_explSet", {
							properties: {
								ProcessOccId: this.oSelectedProcess.OccId,
								LevelId: this.oSelectedProcess.LevelId,
								Explanation: ""
							}
						});
						this.oContainer.setModel(this.oQuestionModel);
						this.oContainer.bindElement(oContext.getPath());
					}
				}
			).finally(function (){
				this.oContainer.getModel("displayModel").setProperty("/explanationBusy", false);
			}.bind(this))

			// Process explanation attachments
			this.oController.getService().getAllProcessExlanationAttachment(this.oSelectedProcess.OccId, this.oSelectedProcess.LevelId).then(
				function (aData) {
					this.oContainer.getModel("displayModel").setProperty("/attachments", aData);
				}.bind(this)
			).finally(function (){
				this.oContainer.getModel("displayModel").setProperty("/attachmentBusy", false)
			}.bind(this))
			
			// Process explanation links
			this.oController.getService().getExplLinks(this.oSelectedProcess).then(
				function (aData) {
					/*this.oController.getView().getModel("ListOfLinksModel").setProperty("/LinksList", aData);
					let sLinksString = "";
					for(var i=0; i<aData.length; i++){
						sLinksString = sLinksString + aData[i].Link + ";";
					}
					this.oController.getView().getModel("ListOfLinksModel").setProperty("/LinksListString", sLinksString);*/
					for(var i=0; i<aData.length; i++){
						aData[i].Dest = "odata";
					}
					this.oController.getView().getModel("DisplayLinksModel").setProperty("/DisplayLinksList", aData);
					this.oContainer.getModel("displayModel").setProperty("/linkBusy", false);
				}.bind(this)
			).finally(function (){
				
			}.bind(this))
		}
		
		handleExplanationFormClear(oController){
			console.log("test");
		}
	}
   

});