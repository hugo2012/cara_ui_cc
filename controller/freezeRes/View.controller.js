sap.ui.define([
	"sap/base/util/UriParameters",
	"sap/base/util/deepClone",
	"sap/ui/Device",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Popover",
	"sap/m/Button",
	"sap/m/library",
	"sap/ui/core/dnd/DragInfo",
	"sap/f/dnd/GridDropInfo",
	"sap/ui/core/library",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"sap/ui/core/Fragment",
	"../modules/Base",
	"../modules/ConfigValueDialogController",
	"sap/ui/model/Filter"
], function (UriParameters, deepClone, Device, Controller, JSONModel, Popover, Button, library, DragInfo, GridDropInfo, coreLibrary,
	MessageToast, MessageBox,
	Fragment, Base, ConfigValueDialogController, Filter) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.freezeRes.View", {
		// Override
		navBack: function (){
			let that = this;
			if (that.getModel("displayModel").getProperty("/countQuesChanged") > 0){
				that.openNavConfirmDialog().then(
					(sAction)=>{
						if (sAction === sap.m.MessageBox.Action.YES){
							Base.prototype.navBack.apply(that);
						}
				})
			} else {
				Base.prototype.navBack.apply(that);
			}
		},
		
		onInit: function () {
			Base.prototype.onInit.apply(this);
			this.getView().setModel(new JSONModel({}), "dataModel");

			this.getView().setModel(new JSONModel({
				questionResponseLayout: sap.f.LayoutType.OneColumn
			}), "displayModel");

			this.getView().setModel(new JSONModel(), "formModel");
			this.getView().setModel(new JSONModel(), "selectionModel");

			this.getOwnerComponent().getRouter().getRoute("FreezeRes-view").attachPatternMatched(this.onRouteMatched, this);
		},

		onAfterRendering: function (oEvent) {
			Base.prototype.onAfterRendering.apply(this);

			this.responseTab.emptifyProcessTable.call(this);
			this.responseTab.emptifyReponseTable.call(this);

			this.responseTab.fillProcessTable.call(this);
			this.responseTab.fillResponseStatus.call(this);
			this.processDependentTab.fillConfigValueTable.call(this);
			this.processDependentTab.refreshConfigValue.call(this);
			this.processIndependentTab.fillProcessIndependentTable.call(this);
			
			this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.OneColumn);
		},

		onRouteMatched: function (oEvent) {
			let oArg = oEvent.getParameter("arguments");
			if (oArg && oArg["?query"]) {
				let oUrlParam = {};
				for (let [sKey] of Object.entries(oArg["?query"])) {
					oUrlParam[sKey] = decodeURIComponent(oArg["?query"][sKey]);
				}
				this.getModel("selectionModel").setProperty("/urlParam", oUrlParam);
			}
		},

		onIconTabBarSelect: function (oEvent){
			let sKey = oEvent.getParameter("key");
			if (sKey !== "maintainConfigValue"){
				this.byId("idIconTabBarMain").getItems().find((oItem) => oItem.getKey() === "maintainConfigValue").setEnabled(false);
			}
		},

		responseTab: {
			getProcessTable: function () {
				return this.byId("processTable");
			},

			getResponseTable: function () {
				return this.byId("responseTable");
			},

			emptifyProcessTable: function (){
				let oProcessTable = this.responseTab.getProcessTable.call(this);
				let sPath = oProcessTable.getBinding("rows").getPath();
				let oModel = oProcessTable.getBinding("rows").getModel();
				oModel.setProperty(sPath, []);
				if (this.responseTab.getProcessTable.call(this).getSelectedIndices().length > 0){
					let iIndex = this.responseTab.getProcessTable.call(this).getSelectedIndices()[0];
					this.responseTab.getProcessTable.call(this).removeSelectionInterval(iIndex, iIndex); 
				}
			},

			emptifyReponseTable: function (){
				let oReponseTable = this.responseTab.getResponseTable.call(this);
				let sPath = oReponseTable.getBinding("items").getPath();
				let oModel = oReponseTable.getBinding("items").getModel();
				oModel.setProperty(sPath, []);
				this.responseTab.getResponseTable.call(this).removeSelections(true, true);
			},

			_setRootData: function (aData) {
				this.getModel("dataModel").setProperty("/questionList", aData);
			},

			_getRootData: function () {
				return this.getModel("dataModel").getProperty("/questionList");
			},

			_setCurrentWorkingData: function (aData) {
				this.getModel("dataModel").setProperty("/questionListTemp", aData);
			},

			_getCurrentWorkingData: function () {
				return this.getModel("dataModel").getProperty("/questionListTemp");
			},

			enableResponseTableDefaultMode: function () {
				let that = this;
				// Enable edit mode
				this.responseTab.getResponseTable.call(that).bindItems({
					path: "dataModel>/questionList",
					template: that.responseTab._getDefaultTemplate.call(this)
				});

				this.getModel("displayModel").setProperty("/enableSaveBtn", false);
				this.getModel("displayModel").setProperty("/enableCancelBtn", false);
				this.getModel("displayModel").setProperty("/enableEditBtn", true);
				this.getModel("displayModel").setProperty("/countQuesChanged", 0);
			},

			fillProcessTable: function (sProjid, sPlant) {
				let that = this;
				let {
					Cocode,
					Legal,
					Plant,
					Projid,
					Processtable
				} = this.getModel("selectionModel").getProperty("/urlParam");
				Promise.all([
					that.getService().getAllQuestionResponseFreeze(Projid, Plant, Legal, Cocode, Processtable)
				]).then(
					([aQuestion, aResAttachment]) => {
						that.responseTab.initWorkingSession.call(that, aQuestion); //Init working session, if there's any changes enable save toolbar
						// that.responseTab.enableResponseTableDefaultMode.call(that);
					})
			},

			fillResponseStatus: function () {
				let that = this;
				that.getService().getAllResponseStatus().then((aData) => {
					that.getModel("dataModel").setProperty("/responseStatusList", aData);
				})
			},

			// Return of entries of payload
			createQuesResponseTransactionPayload: function (oSourceData, oCurrentData) {
				let aTransactionData = [];

				// Only update changed data
				let {
					isQuestionResChange,
					isInscopeChange,
					isResAttachmentChange
				} = this.responseTab._checkIfQuestionChanged(oSourceData, oCurrentData);
				if (isInscopeChange) {
					aTransactionData.push({
						method: "Update",
						type: "Inscope",
						payload: this.responseTab._mapTableData2QuestionInscopeBasicPayload.call(this, oCurrentData)
					});
				}
				if (isQuestionResChange) {
					aTransactionData.push({
						method: "Update",
						type: "Question",
						payload: this.responseTab._mapTableData2QuestionResponseBasicPayload.call(this, oCurrentData)
					});
				}
				if (isResAttachmentChange) { // Response, attachment
					let oBasicPayload = this.responseTab._mapTableData2ResponseAttachmentBasicPayload.call(this, oCurrentData);
					aTransactionData = aTransactionData.concat(oCurrentData.attachment.reduce((aSum, oAttachmentInfo) => {
						// If attachment has change create payload
						if (oAttachmentInfo.Status === "NoChange") {} else if (oAttachmentInfo.Status === "Replaced") {

							aSum.push({
								method: "Delete",
								type: "Attachment",
								payload: Object.assign({}, oBasicPayload, {
									Oldfilename: oAttachmentInfo.removeInfo.Filename,
									Filename: "",
									Mimetype: oAttachmentInfo.removeInfo.Mimetype
								})
							});

							aSum.push({
								method: "Create",
								type: "Attachment",
								payload: Object.assign({}, oBasicPayload, {
									Oldfilename: "",
									Filename: oAttachmentInfo.Filename,
									Mimetype: oAttachmentInfo.Mimetype,
									Value: oAttachmentInfo.Value,
									fileBlob: oAttachmentInfo.fileBlob
								})
							});
						} else if (oAttachmentInfo.Status === "Removed") {
							aSum.push({
								method: "Delete",
								type: "Attachment",
								payload: Object.assign({}, oBasicPayload, {
									Oldfilename: oAttachmentInfo.removeInfo.Filename,
									Filename: "",
									Mimetype: oAttachmentInfo.removeInfo.Mimetype
								})
							});
						} else if (oAttachmentInfo.Status === "New") {
							aSum.push({
								method: "Create",
								type: "Attachment",
								payload: Object.assign({}, oBasicPayload, {
									Oldfilename: "",
									Filename: oAttachmentInfo.Filename,
									Mimetype: oAttachmentInfo.Mimetype,
									Value: oAttachmentInfo.Value,
									fileBlob: oAttachmentInfo.fileBlob
								})
							});
						}

						return aSum;
					}, []));
				}

				return aTransactionData;
			},

		_mapTableData2ResponseAttachmentBasicPayload: function (oTableData) {
				return {
					Projid: oTableData.Projid,
					SubscenarioId: oTableData.SubscenarioId,
					L3Id: oTableData.L3Id,
					Legal: oTableData.Legal,
					Solmanid: oTableData.Solmanid,
					Cocode: oTableData.Cocode,
					Plant: oTableData.Plant,
					Bmsprocess: oTableData.Bmsprocess,
					Quescounter: oTableData.Quescounter,
					L3vOccId: oTableData.l3voccid,
					L3OccId: oTableData.l3occid,
					L2OccId: oTableData.l2voccid,
					Version: "", // This may will be override
					Filename: "", // This may will be override
					// Response: oTableData.response,
				}
			},

			_mapTableData2QuestionResponseBasicPayload: function (oTableData) {
				let oPayload = {
					...oTableData
				};
				// oPayload.Rollout = oPayload.Rollout === "yes" ? true : false;
				delete oPayload.Rollout;
				delete oPayload.attachment;
				delete oPayload.__metadata;
				delete oPayload.allowFetchAttachment;
				return oPayload;
			},

			_mapTableData2QuestionInscopeBasicPayload: function (oTableData) {
				let oPayload = {
					...oTableData
				};
				oPayload.L3vOccId = oTableData.l3voccid;
				oPayload.Solmanid = oTableData.solmanid,

				delete oPayload.attachment;
				delete oPayload.__metadata;
				delete oPayload.allowFetchAttachment;
				return oPayload;
			},


			onProcessTableSelectionChange: function (oEvent) {
				if (oEvent.getSource().getSelectedIndices().length > 0 ){
					let oData = oEvent.getParameter("rowContext").getObject();
					let aQuestionList = oData.questionList;
					this.getModel("dataModel").setProperty("/currentProcessQuestionList", aQuestionList);
					this.responseTab.getResponseTable.call(this).removeSelections(true, true);
					this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.TwoColumnsMidExpanded);
				}
			},

			onRowActionPress: function (oEvent){
				let oProcessTable = this.responseTab.getProcessTable.call(this);
				let iIndex = oEvent.getSource().getParent().getParent().getIndex();
				oProcessTable.setSelectedIndex(iIndex);
			},

			onTableSelectionChange: function (oEvent) {
				if (oEvent.getParameter("listItem")){
					let oData = oEvent.getParameter("listItem").getBindingContext("dataModel").getObject();
					this.getView().getModel("formModel").setProperty("/", oData);
					this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.ThreeColumnsMidExpanded);

					let iIndex = this.responseTab.getCurrentWorkingDataIndex.call(this, oData);
					this.getModel("displayModel").setProperty("/selectedQuestionIndex",  iIndex);
				} else {
					this.getModel("displayModel").setProperty("/selectedQuestionIndex",  -1)
				}
			},
			
			onSignoffBtnPress: function (oEvent) {
				let that = this;
				this.openBusyDialog("...reviewing questions and sign off").then((oBusyDialog)=>{
					let aData = that.responseTab._getRootData.call(this);

					let aPayload = aData.map((oData) => {
						return Object.assign(that.responseTab._mapTableData2QuestionResponseBasicPayload(oData), {
							Signoff: true
						});
					});
					let aUpdatePromise = aPayload.map((oPayload) => {
						return that.getService().updateQuestionResponseFreeze(oPayload);
					});
	
					Promise.all(aUpdatePromise).then(() => {
						oBusyDialog.close();
						MessageBox.success("Signoff success");
					}).catch((oError) => {
						let message = JSON.parse(oError.responseText).error.message.value;
						oBusyDialog.close();
						MessageBox.error(message);
					}).finally(() => {
						that.responseTab.fillProcessTable.call(that);
						that.responseTab.fillResponseStatus.call(that);
						if (that.responseTab.getProcessTable.call(that).getSelectedIndices().length > 0){
							let iIndex = that.responseTab.getProcessTable.call(that).getSelectedIndices()[0];
							that.responseTab.getProcessTable.call(that).removeSelectionInterval(iIndex, iIndex); 
						}
						that.responseTab.getResponseTable.call(that).removeSelections(true, true);
						that.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.OneColumn);
					});

				});
			},

			
			genericAttachmentBtnPressHandler: function (oItem) {
				let that = this;
				let sPath = oItem.getBindingContext("dataModel").getPath();
				let oQuestion = oItem.getBindingContext("dataModel").getObject();

				let {
					Cocode,
					Legal,
					Plant,
					Projid,
					Processtable
				} = this.getModel("selectionModel").getProperty("/urlParam");

				let {
					L3Id,
					Solmanid,
					SubscenarioId,
					Quescounter
				} = oQuestion;

				if (oQuestion.allowFetchAttachment) {
					that.setBusy(true);
					that.getService().getAllResponseAttachment(Projid, Plant, Legal, Cocode, Processtable, SubscenarioId, L3Id, Solmanid, Quescounter).then((
						aAttachment) => {
						oQuestion.attachment = aAttachment;
						oQuestion.attachment = aAttachment.map((oResVar) => {
							return {
								Filename: oResVar.Filename,
								Mimetype: oResVar.Mimetype,
								Value: oResVar.Value,
								Status: "NoChange" // Local value, don't submit to BE
							}
						});

						oQuestion.allowFetchAttachment = false;
						that.responseTab.openFileUploadDialog.call(that, oQuestion.attachment);

					}).finally(() => {
						that.setBusy(false);
					})
				} else {
					that.responseTab.openFileUploadDialog.call(that, oQuestion.attachment);
				}
			},

			openFileUploadDialog: function (aAttachmentInfo) {
				let that = this;
				let oView = that.getView();
				if (!that.getFileUploadDialog()) {
					// set the view to busy state
					oView.setBusy(true);
					// load asynchronous XML fragment
					Fragment.load({
						id: oView.getId(),
						name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.FileUploader",
						controller: that
					}).then(function (oDialog) {
						oView.setBusy(false);
						oView.addDependent(oDialog);
						oDialog.open();

						// Extract row context
						that.fileUploader._setUploadedAttachmentListData.call(that, aAttachmentInfo);
					});
				} else {
					this.getFileUploadDialog().open();
					// Extract row context
					that.fileUploader._setUploadedAttachmentListData.call(that, aAttachmentInfo);
				}
			},

			initWorkingSession: function (aQuestionData) {
				let that = this;
				aQuestionData.forEach((oQuestion) => {
					oQuestion.allowFetchAttachment = true;
					oQuestion.attachment = [];
				});

				that.responseTab._setRootData.call(that, aQuestionData);
				let aClonedData = deepClone(aQuestionData);
				that.responseTab._setCurrentWorkingData.call(that, aClonedData);

				// Create array to check change status, for display only
				this.getModel("displayModel").setProperty("/questionChangeList", Array.apply(false, Array(aClonedData.length)));
				this.getModel("displayModel").setProperty("/countQuesChanged", 0);
				this.getModel("displayModel").setProperty("/questionErrorList", Array.apply(false, Array(aClonedData.length)));
				this.getModel("displayModel").setProperty("/countQuesError", 0);
				this.getModel("displayModel").setProperty("/isSignedOff", aQuestionData.find((oQuestion)=> oQuestion.Signoff) != null)

				// Convert questionList to processList, use current working data: clonedData
				let mProcessMap = aClonedData.reduce((mSum, oQuestion) => {
					let sKey = [oQuestion.Solmanid, oQuestion.L3Id, oQuestion.SubscenarioId].join("-");
					if (!mSum[sKey]) {
						mSum[sKey] = {
							e2edesc: oQuestion.e2edesc,
							Solmanid: oQuestion.Solmanid,
							L3Id: oQuestion.L3Id,
							SubscenarioId: oQuestion.SubscenarioId,
							Rollout: oQuestion.Rollout,
							questionList: [oQuestion],
							processKey : sKey,
							nodes: [],
							isRootNode: true, // Default root node
						}
					} else {
						mSum[sKey].questionList.push(oQuestion);
					}

					return mSum;
				}, {});

				// Convert process map to tree format, no impact to real data, only format for displaying
				Object.entries(mProcessMap).forEach(([sProcessKey, oProcess]) => {
					// Try to get parent node
					let aParentComp = sProcessKey.split(".");
					aParentComp.pop(); // Remove last comp

					let sParentId = aParentComp.join(".");
					if (mProcessMap[sParentId]){
						mProcessMap[sParentId].nodes.push(oProcess);
						oProcess.isRootNode = false
					}
				});
				let aProcessTree = Object.entries(mProcessMap).reduce((aSum, [ sProcessKey, oProcess]) => {
					if (oProcess.isRootNode){ 
						aSum.push(oProcess);
					}

					return aSum;
				}, [])

				that.getModel("dataModel").setProperty("/processList", aProcessTree);
				this.getModel("displayModel").setProperty("/enableFooter", false);
			},

			onSaveBtnPress: function (oEvent) {
				// This is temp data because is in edit mode
				let that = this;
				this.openBusyDialog("...saving").then((oBusyDialog)=>{
					let aSourceData = that.responseTab._getRootData.call(that)
					let aTempData = that.responseTab._getCurrentWorkingData.call(that);
					let aTransaction = aTempData.reduce((aSum, oCurrentData, iIndex) => {
						let aNewPayload = that.responseTab.createQuesResponseTransactionPayload.call(that, aSourceData[iIndex], oCurrentData);
						aSum = aSum.concat(aNewPayload);
						return aSum;
					}, []);

					let aPromise = aTransaction.map((oTransaction) => {
						if (oTransaction.type == "Attachment" && oTransaction.method == "Create") {
							return that.getService().createResponseAttachment(oTransaction.payload);
						} else if (oTransaction.type == "Attachment" && oTransaction.method == "Update") {
							return that.getService().updateResponseAttachment(oTransaction.payload);
						} else if (oTransaction.type == "Attachment" && oTransaction.method == "Delete") {
							return that.getService().deleteResponseAttachment(oTransaction.payload);
						} else if (oTransaction.type == "Question" && oTransaction.method == "Update") {
							return that.getService().createQuestionResponseFreeze(oTransaction.payload);
						} else if (oTransaction.type == "Inscope" && oTransaction.method == "Update") {
							return that.getService().updateScope(oTransaction.payload, {
								Rollout: oTransaction.payload.Rollout
							});
						}
					})
					Promise.allSettled(aPromise).then(() => {
						oBusyDialog.close();
						MessageBox.success("Save success");
					}).catch(() => {
						oBusyDialog.close();
						MessageBox.error("Error while trying to save !");
					}).finally(() => {
						that.responseTab.fillProcessTable.call(this);
						that.responseTab.fillResponseStatus.call(this);
						this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.OneColumn);
					})
				});
			},

			onCancelBtnPress: function (oEvent) {
				let aQuestion = this.responseTab._getRootData.call(this);
				this.responseTab.initWorkingSession.call(this, aQuestion); //Init working session, if there's any changes enable save toolbar
				this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.OneColumn);
			},

			onTextAreaLiveChange: function (oEvent) {
				// Update data now 
				let oQuestionTable = this.responseTab.getResponseTable.call(this);
				let oSelectedItem = oQuestionTable.getSelectedItem();
				if (oSelectedItem){
					// Find index of the data
					let iIndex = this.responseTab.getCurrentWorkingDataIndex.call(this, oSelectedItem.getBindingContext("dataModel").getObject());
					this.responseTab.onDataChange.call(this, iIndex);
				}
			},

			onResponseStatusSelectChange: function (oEvent) {
				// Update data now 
				let oQuestionTable = this.responseTab.getResponseTable.call(this);
				let oSelectedItem = oQuestionTable.getSelectedItem();
				if (oSelectedItem){
					let sPropertyPath = oEvent.getSource().getBindingInfo("selectedKey").parts[0].path.replace("/", "");
					let oData = oSelectedItem.getBindingContext("dataModel").getObject();
					oData[sPropertyPath] = oEvent.getParameter("selectedItem").getKey();
					
					// Find index of the data
					let iIndex = this.responseTab.getCurrentWorkingDataIndex.call(this, oSelectedItem.getBindingContext("dataModel").getObject());
					this.responseTab.onDataChange.call(this, iIndex);
				}
			},

			onInscopeSelectChange: function (oEvent) {
				let that = this;
				let sPropertyToUpdate = oEvent.getSource().getBindingInfo("state").parts[0].path;
				// A process contain multiple questions, trigger 1 question change is enough
				let oData = oEvent.getSource().getParent().getBindingContext("dataModel").getObject().questionList[0];
				oData[sPropertyToUpdate] = oEvent.getParameter("state");
				let iIndex = this.responseTab.getCurrentWorkingDataIndex.call(this, oData);
				that.responseTab.onDataChange.call(that, iIndex);
				
				// this.responseTab.getProcessTable.call(that).setSelectedIndex(iIndex);
			},
			// Generic funcion for capturing changes
			onDataChange: function (iDataIndex) {
				if (iDataIndex <= -1){
					return;
				}
				
				let that = this;
				let aRootData = that.responseTab._getRootData.call(that);
				let aCurrentData = that.responseTab._getCurrentWorkingData.call(that);
				let bIsChanged = this.responseTab._checkIfQuestionChanged(
					aRootData[iDataIndex], aCurrentData[iDataIndex]).isChange;
				
				// Update changed display
				this.getModel("displayModel").setProperty("/questionChangeList" + "/" + iDataIndex, bIsChanged);
				let iCountChange = this.getModel("displayModel").getProperty("/questionChangeList").reduce(
					(iCount, bIsChanged) => {
						if (bIsChanged) {
							++iCount;
						}
						return iCount;
					}, 0);
				this.getModel("displayModel").setProperty("/countQuesChanged", iCountChange);
				
				// Check data, update error display
				// Question is changed and response is empty
				let bHasError = bIsChanged && !aCurrentData[iDataIndex].Response;
				this.getModel("displayModel").setProperty("/questionErrorList" + "/" + iDataIndex, bHasError);
				this.getModel("displayModel").setProperty("/countQuesError", this.getModel("displayModel").getProperty("/questionErrorList").reduce(
					(iCount, bHasError) => {
						if (bHasError) {
							++iCount;
						}
						return iCount;
					}, 0)
				);
				
				if (iCountChange > 0){
					this.getModel("displayModel").setProperty("/enableFooter", true);
				}
			},
			
			getCurrentWorkingDataIndex: function (oCurrentWorkingData){
				return this.responseTab._getCurrentWorkingData.call(this).findIndex((oData) => oData == oCurrentWorkingData);
			},

			_checkIfQuestionChanged: function (oSourceQuestion, oCurrentQuestion) {
				let oRet = {
					isChange: false, // Summary status
					isQuestionResChange: false,
					isInscopeChange: false, // Inscope change
					isResAttachmentChange: false // Reponse and attachment change
				};
				// Only incope, response, attachment is allowed to change
				if (oSourceQuestion.Rollout != oCurrentQuestion.Rollout) {
					oRet.isInscopeChange = true;
				}
				if (oSourceQuestion.Response != oCurrentQuestion.Response) {
					oRet.isQuestionResChange = true;
				}

				if (oSourceQuestion.Status != oCurrentQuestion.Status) {
					oRet.isQuestionResChange = true;
				}

				// Check if any attachment has status != "NoChange"
				oRet.isResAttachmentChange = oRet.isResAttachmentChange || oCurrentQuestion.attachment.some((oAttachment) => oAttachment.Status !==
					"NoChange");
				oRet.isChange = oRet.isQuestionResChange || oRet.isResAttachmentChange || oRet.isInscopeChange;
				return oRet;
			},
		},

		fileUploader: {
			getUploadedAttachmentList: function () {
				return this.byId("uploadedFileList");
			},
			_setUploadedAttachmentListData: function (aData) {
				let oBinding = this.fileUploader.getUploadedAttachmentList.call(this).getBinding("items");
				let sPath = oBinding.getPath();
				let oModel = oBinding.getModel();
				oModel.setProperty(sPath, aData);
			},
			_getUploadedAttachmentListData: function (aData) {
				let oBinding = this.fileUploader.getUploadedAttachmentList.call(this).getBinding("items");
				let sPath = oBinding.getPath();
				let oModel = oBinding.getModel();
				return oModel.getProperty(sPath);
			},

			onFileChange: function (oEvent) {
				var oFile = oEvent.getParameters("files").files[0];
				this.getModel("selectionModel").setProperty("/selectedFile", oFile);
			},

			onAddAttachmentButtonPress: function (oEvent){
				let that = this;
				let oFile = that.byId("idFileUploaderView").getController().getFileBlob();
				
				let sFileName = oFile.name;
				let sFileType = oFile.type;

				let oBinding = that.fileUploader.getUploadedAttachmentList.call(that).getBinding("items");
				let sPath = oBinding.getPath();
				let oModel = oBinding.getModel();
				let aAttachmentInfo = oModel.getProperty(sPath);
				let bAdded = false;

				let oBindingContext = this.responseTab.getResponseTable.call(this).getSelectedItem().getBindingContext("dataModel").getObject();
				let oPayload =  Object.assign({}, this.responseTab._mapTableData2ResponseAttachmentBasicPayload(oBindingContext), {
					Filename: sFileName,
					Mimetype: sFileType
				})
			
				for (let oAttachment of aAttachmentInfo) {
					// Try to add to removed item
					if (oAttachment.Status === "Removed") {
						// Replace with new file
						oAttachment.Status = "Replaced";
						oAttachment.Filename = sFileName;
						oAttachment.Mimetype = sFileType;
						oAttachment.fileBlob = oFile;

						bAdded = true;
					}
				}

				if (!bAdded && aAttachmentInfo.length < 3) {
					// Try add new attachment
					aAttachmentInfo.push({
						Status: "New",
						Filename: sFileName,
						Mimetype: sFileType,
						fileBlob: oFile
					})
				}

				// Update attachment
				oModel.setProperty(sPath, aAttachmentInfo);
				that.fileUploader.getUploadedAttachmentList.call(that).getBinding("items").refresh(true);
			},
			onDeleteUploadedFile: function (oEvent) {
				let sPath = oEvent.getParameter("listItem").getBindingContext("selectionModel").getPath();
				let oAttachment = oEvent.getParameter("listItem").getBindingContext("selectionModel").getObject();
				if (oAttachment.Status == "NoChange") {
					oAttachment.removeInfo = { // This file was removed
						Filename: oAttachment.Filename,
						Mimetype: oAttachment.Mimetype
					}
					oAttachment.Status = "Removed";
				} else if (oAttachment.Status == "New") {
					// Just remove the attachment
					let aData = this.fileUploader._getUploadedAttachmentListData.call(this);
					let iIndex = aData.indexOf(oAttachment);
					if (iIndex > -1) {
						aData.splice(iIndex, 1);
					}
				} else if (oAttachment.Status == "Replaced") {
					// NoChange -> Removed -> Replace -> Removed
					// removeInfo already there, no need for update
					oAttachment.Status = "Removed";
				}

				oEvent.getSource().getBinding("items").refresh(true);;
			},
			onCloseBtnPress: function (oEvent) {
				let oTable = this.responseTab.getResponseTable.call(this);
				let oSelectedItem = this.responseTab.getResponseTable.call(this).getSelectedItem();
				// let sWorkingResponsePath = this.getModel("selectionModel").getProperty("/selectedResponsePath");
				let aAttachmentInfo = this.fileUploader._getUploadedAttachmentListData.call(this);
				this.getModel("dataModel").setProperty(oSelectedItem.getBindingContext("dataModel").getPath() + "/attachment", aAttachmentInfo);
				
				// Trigger item change of current item
				this.responseTab.onDataChange.call(this, this.responseTab.getCurrentWorkingDataIndex.call(this, oSelectedItem.getBindingContext("dataModel").getObject()));
				this.getFileUploadDialog().close();
			}
		},

		formTab: {
			onSaveBtnPress: function () {
				// Update form data to current working question
				let oBindingContext = this.responseTab.getResponseTable.call(this).getSelectedItem().getBindingContext("dataModel");
				let sSelectedItemPath = oBindingContext.getPath();
				let oModel = oBindingContext.getModel();
				let oData = oModel.getProperty(sSelectedItemPath);
				let oFormData = this.getModel("formModel").getProperty("/");

				oData.Question = oFormData.Question;
				oData.Response = oFormData.Response;

				// Trigger update
				oModel.setProperty(sSelectedItemPath, oData);
				this.formTab.hideForm.call(this);
			},

			onAttachmentBtnPress: function () {
				let oItem = this.responseTab.getResponseTable.call(this).getSelectedItem();
				this.responseTab.genericAttachmentBtnPressHandler.call(this, oItem);
			},
			
			openConfigValueVisibleFormatter: function (iSelectedQuestionIndex){
				if (iSelectedQuestionIndex != undefined && iSelectedQuestionIndex != -1){
					let oQuestion = this.responseTab._getRootData.call(this)[iSelectedQuestionIndex];
					if (oQuestion.Workstream === "Configuration"){
						return true;
					} else {
						return false;
					}
					
				} else {
					return false;
				}
			},

			openConfigValueEnableFormatter : function (iSelectedQuestionIndex){
				if (iSelectedQuestionIndex != undefined && iSelectedQuestionIndex != -1){
					let oQuestion = this.responseTab._getRootData.call(this)[iSelectedQuestionIndex];
					return oQuestion.Inscope;
				} else {
					return false;
				}
			},

			responseTextAreaFormatter: function (sValue, iSelectedQuestionIndex){
				if (iSelectedQuestionIndex != undefined && iSelectedQuestionIndex != -1 && this.getModel("displayModel").getProperty("/questionErrorList" + "/" + iSelectedQuestionIndex)){
					return sap.ui.core.ValueState.Error;
				};

				return sap.ui.core.ValueState.None;
			},

			hideForm: function () {
				this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.OneColumn);
				this.responseTab.getResponseTable.call(this).removeSelections();
			}
		},

		processDependentTab: {
			refreshConfigValue: function (){
				this.byId("idFilterMessage").setVisible(false);
				this.byId("configValueTable").getBinding("items").filter([
					new Filter({
						path : 'Action', operator : 'EQ', value1 : 'Localized Settings (Plant Input Required)'
					})
				]);
			},

			getConfigValueTable: function () {
				return this.byId("configValueTable");
			},
			getDialogConfigValueTable: function () {
				return this.byId("idEditTable");
			},
			getDialogR3ConfigValueTable: function () {
				return this.byId("updateR3Table");
			},
			fillConfigValueTable: function () {
				let that = this;
				let {
					Cocode,
					Legal,
					Plant,
					Projid,
					Processtable
				} = this.getModel("selectionModel").getProperty("/urlParam");
				this.getService().getAllReport(Projid, Plant, Legal, Cocode, Processtable).then((aData) => {
					that.getModel("dataModel").setProperty("/configValueList", aData);
				})
			},

			onCloseMessageStrip: function (oEvent){
				this.processDependentTab.refreshConfigValue.call(this);
			},

			onOpenConfigValueBtnPress: function (oEvent){
				let oQuestionTable = this.responseTab.getResponseTable.call(this);
				let oSelectedItem = oQuestionTable.getSelectedItem();
				let sSolmanId = oSelectedItem.getBindingContext("dataModel").getProperty("Solmanid");
				let sProcess = sSolmanId
					||  oSelectedItem.getBindingContext("dataModel").getProperty("L3Id")
					||  oSelectedItem.getBindingContext("dataModel").getProperty("SubscenarioId");

				this.processDependentTab.getConfigValueTable.call(this).getBinding("items").filter([
						new Filter({
							path: "Solmanid",
							operator: sap.ui.model.FilterOperator.EQ,
							value1: sSolmanId
						}),
						new Filter({
							path: "Action",
							operator: sap.ui.model.FilterOperator.EQ,
							value1: 'Localized Settings (Plant Input Required)'
						})
					]
				)
				this.byId("idFilterMessage").setVisible(true);
				this.getModel("displayModel").setProperty("/configValueInitialProcess", sProcess);
				this.byId("idIconTabBarMain").getItems().find((oItem) => oItem.getKey() === "maintainConfigValue").setEnabled(true);
				this.byId("idIconTabBarMain").setSelectedKey("maintainConfigValue");
			},

			onConfigValueTableSelectionChange: function (oEvent){
				let oItem = oEvent.getSource().getSelectedItem();
				this.getModel("selectionModel").setProperty("/hasSelectedConfigValue", oItem != null);
			},
			
			onOpenConfigValue: function (oEvent) {
				let oSelectedContext =  this.processDependentTab.getConfigValueTable.call(this).getSelectedItem().getBindingContext("dataModel").getObject();
				this.configValueDialog.openDialog.call(this, oSelectedContext)
			},
	
		},

		processIndependentTab: {
			getTable: function () {
				return this.byId("processIndepentTable");
			},

			fillProcessIndependentTable: function (){
				let {
					Processtable
				} = this.getModel("selectionModel").getProperty("/urlParam");
				
				this.getService().getAllProcessIndependentConfiguration(Processtable).then((aData)=>{
					this.getModel("dataModel").setProperty("/processIndependentList", aData);
				})
			},

			onTableSelectionChange: function (oEvent){
				let oItem = oEvent.getSource().getSelectedItem();
				this.getModel("selectionModel").setProperty("/hasSelectedProcessIndependent", oItem != null);
			},

			
			onOpenConfigValue: function (oEvent) {
				let {Processtable} = this.getModel("selectionModel").getProperty("/urlParam");
				let oSelectedContext =  this.processIndependentTab.getTable.call(this).getSelectedItem().getBindingContext("dataModel").getObject();
				oSelectedContext.Proresp = Processtable; // Proresp is not avaiable in the entity yet
				this.configValueDialog.openDialog.call(this, oSelectedContext)
			},
		},

		configValueDialog: ConfigValueDialogController,

		getFileUploadDialog: function () {
			return this.byId("scopeUploadFileUploadDialog");
		}
	});
});