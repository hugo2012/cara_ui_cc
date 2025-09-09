sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"sap/m/MessageBox",
	"sap/ui/core/Fragment",
	"../modules/ImgMasterHelper",
	"../modules/Base",
	"../modules/DataTracking"
], function (Controller, JSONModel, Filter, FilterOperator, Sorter, MessageBox,Fragment, ImgMasterHelper, Base, DataTracking) {
	"use strict";
	
	const VIEW_MODEL = "detailModel";
	const DISPLAY_MODEL = "filterModel";
	
	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.assignConfig.ConfigurationDetail", {
		selectedContext: null,
		// Tracking data change on navigate back
		dataTracking: new DataTracking(function (oController){
			return oController.getView().getModel("detailModel").getProperty("/configurationNodes")

		}),
		navBack: function (){
			this.navBackWithDataChecking();
		},
		/* =========================================================== */
		/* Event handlers                                              */
		/* =========================================================== */
		onInit: function () {
			Base.prototype.onInit.apply(this);

			// Init model
			this._oODataModel = this.getOwnerComponent().getModel("ProcessToActivity");
			this._oViewModel = new JSONModel({
				configurationNodes: []
			});
			this._oDisplayModel = new JSONModel({
			});
			this._oDialogModel = new JSONModel({
				views: []
			});
			this.getView().setModel(this._oViewModel, VIEW_MODEL);
			this.getView().setModel(this._oDisplayModel, DISPLAY_MODEL);

			// Routing configuration
			this.getOwnerComponent().getRouter().getRoute("AssignConfig-edit").attachPatternMatched(this.onRouteMatched, this);

			// Table custom style
			// On table update - update the hightlighed row and check release button
			this.getView().byId("detailTable").attachUpdateFinished(function () {
				this._hightLightRow();
				this._checkReleasebtn();
			}.bind(this));

			// Subscribe for item selection from ConfigurationNodeTable
			sap.ui.getCore().getEventBus().subscribe("AssignConfig", "NodeTableUpdateSelectedImg", function (sChannel, sEvent, oData) {
				let { bIsRemove,  aItem } = oData;
				var aNewConfigNode = aItem.map(this.mapper.imgNode2ConfigurationNode.bind(this)); // New items
				var aCurrentNode = this._oViewModel.getProperty("/configurationNodes"); // Current items
				
				// Try to add new node to current table if possible
				if (bIsRemove) { // Remove Item

					// Check if new node is existed then remove it
					aNewConfigNode.forEach(function (oRemoveItem) {
						let iExistedNodeIndex = aCurrentNode.findIndex((oItem) => oItem.ImgPath === oRemoveItem.ImgPath);
						if (iExistedNodeIndex != -1 && aCurrentNode[iExistedNodeIndex].isDraft) {
							// This node is draft
							// Remove the node also the draft record in odatamodel
							aCurrentNode[iExistedNodeIndex].records.forEach(function (oRecord){
								this._oODataModel.deleteCreatedEntry(oData.record);
							}.bind(this))
							aCurrentNode.splice(iExistedNodeIndex, 1);
						} else if (iExistedNodeIndex != -1) {
							sap.m.MessageBox.error("This node is saved. Please delete using delete button", {
								icon: sap.m.MessageBox.Icon.WARNING,
								title: "Warning",
								initialFocus: null
							});
						}
					}.bind(this));

					this._oViewModel.setProperty("/configurationNodes", aCurrentNode);
				} else {
					// Check if a item is exists if yes don't add it
					aNewConfigNode.forEach(function (oNewItem) {
						let iExistedNodeIndex = aCurrentNode.findIndex((oItem) => oItem.ImgPath === oNewItem.ImgPath);
						if (iExistedNodeIndex == -1 ){
							// Create new draft in odatamodel
							let oContext = this._oODataModel.createEntry("zreleaseSet", {
								properties: this.mapper.configurationNode2BasicRecord.call(this, oNewItem)
							})
							oNewItem.records = [oContext];
							aCurrentNode.push(oNewItem);
						}
						else {
							sap.m.MessageBox.error("This is Already Existing Node , Please Select Different Node", {
								icon: sap.m.MessageBox.Icon.WARNING,
								title: "Warning",
								initialFocus: null
							});
						}
					}.bind(this));
				
					this._oViewModel.setProperty("/configurationNodes", aCurrentNode);
				}
			}.bind(this));

			ImgMasterHelper.promiseGetAllImgMaster.call(this); // Store all img node   
		},
		
		onAfterRendering: function (){
			Base.prototype.onAfterRendering.apply(this);

			
		},
		
		onRouteMatched: function (oEvent) {
			let oArg = oEvent.getParameter("arguments");
			let oParam = {};
			if (oArg && oArg["?query"]) {
				for (const [key, value] of Object.entries(oArg["?query"])) {
					oParam[key] = decodeURIComponent(value);
				}

			}
			this._oViewModel.setProperty("/urlParams", oParam);

			var {
				template,
				templateref,
				mode,
				solmanidfrom,
				solmanidto,
				solmanfrdes,
				solmantodes,
				l3voccidfrom,
				l3voccidto
			} = oParam;
			if (mode === "C") {
				this._oViewModel.setProperty("/targetProcessInfo", {
					SolmainId: solmanidto,
					L3vOccId: l3voccidto,
					SolmainDes : solmantodes,
					Template: template
				});
			} else {
				this._oViewModel.setProperty("/targetProcessInfo", {
					SolmainId: solmanidfrom,
					L3vOccId: l3voccidfrom,
					SolmainDes : solmanfrdes,
					Template: template
				});
			}

			// Model for checking release and save button
			this.getView().setModel(new JSONModel({
				enableReleased: false,
				enableSaveDraft: true
			}), "filterModel");

			this._oViewModel.setProperty("/configurationNodes", []);
			this._oODataModel.resetChanges();
			this.fillConfigurationTable();
		},

		onInputChange: function (oEvent){
			var oData = oEvent.getSource().getParent().getBindingContext(VIEW_MODEL).getObject();
			oData.Comments = oEvent.getParameters().value;
			this._hightLightRow();
			this._checkReleasebtn();
		},
		
		onRowDelete: function (oEvent) {
			let oRow = oEvent.getSource().getParent();
			sap.m.MessageBox.warning("Are you sure you want to delete this node ?", {
				actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.CANCEL],
				emphasizedAction: sap.m.MessageBox.Action.YES,
				onClose: function (sAction) {
					if (sAction === sap.m.MessageBox.Action.YES) {
						this._deleteRow(oRow);
					}
				}.bind(this)
			});
		},

		onSaveDraftBtnPressed: function () {
			this.saveDraft();
		},
	
		onReleaseBtnPressed: function () {
			let that = this;
			that.setGlobalBusy(true);
			that.updateODataModellWithNewStatus("RELEASE");

			if (!that._oODataModel.hasPendingChanges()){
				MessageBox.success("Release processes success");
				that.setGlobalBusy(false);
				return;
			}

			let aSavePromise = that.triggerSavePendingChange();
			Promise.allSettled(aSavePromise).then((aResult) => {
				let aErrorMessage = [];
				aResult.forEach((oResult) => {
					if (oResult?.value?.error) {
						aErrorMessage.push(
							that.getService().getErrorMessage(oResult.value.error) || 'Unknown error');
					}
				});
				if (aErrorMessage.length) {
					that.showMultileLineErrorMessageBox("Error while saving these line items:", aErrorMessage);
				} else {
					MessageBox.success("Release processes success");
				}
			}).finally(()=>{
				that.setGlobalBusy(false);
				that._oODataModel.resetChanges();
				that.fillConfigurationTable();
			})
		},

	
		onZoomOut: function (oEvent) {
			var oSlider = this.getView().byId("idImgSlider"),
				zVal = oSlider.getValue(),
				newVal;
			if (zVal % 10 == 0) {
				newVal = zVal - 10;
			} else if (zVal % 10 < 5) {
				newVal = Math.round(zVal / 10) * 10;
			} else {
				newVal = Math.round(zVal / 10) * 10 - 10;
			}
			this.getView().byId("idImgSlider").setValue(newVal);
			this.getView().byId("idImgSlider").fireLiveChange({
				value: newVal
			});
		},
		onZoomIn: function (oEvent) {
			var oSlider = this.getView().byId("idImgSlider"),
				zVal = oSlider.getValue(),
				newVal;
			if (zVal % 10 == 0) {
				newVal = zVal + 10;
			} else if (zVal % 10 >= 5) {
				newVal = Math.round(zVal / 10) * 10;
			} else {
				newVal = Math.round(zVal / 10) * 10 + 10;
			}
			this.getView().byId("idImgSlider").setValue(newVal);
			this.getView().byId("idImgSlider").fireLiveChange({
				value: newVal
			});
		},
		onLiveZoom: function (oEvent) {
			var iCurVal = oEvent.getParameter("value");
			var iStableScaleVal = 100;
			var fNextScale = iCurVal / iStableScaleVal;
			$(".sapMListTblCnt").css('transform', `scale(${fNextScale})`);
		},
		onMinMax: function (oEvent) {
			let {
				state
			} = oEvent.getParameters();
			if (state) {
				this.getOwnerComponent().getModel("comparisonProcessbasedConfigurationModel").setProperty("/detailScreenRatio", "100%");
			} else {
				this.getOwnerComponent().getModel("comparisonProcessbasedConfigurationModel").setProperty("/detailScreenRatio", "50%");
			}
		},

		/* =========================================================== */
		/* Updating the UI                                             */
		/* =========================================================== */
		checkIfEnableKeyParam: function (sAction, sCategory) {
			if (!sAction || !sCategory){
				return false;
			}

			let sUpperCaseAction = sAction.toUpperCase();
			let sUpperCaseCategory = sCategory.toUpperCase();
			if (sUpperCaseAction === 'CENTRAL SETTINGS (PLANT INDEPENDENT SETTINGS)' && sUpperCaseCategory ===
				'PROCESS DEPENDENT CONFIGURATION') {
				return true;
			} else if (sUpperCaseAction === 'LOCALIZED SETTINGS (PLANT INPUT NOT REQUIRED)' && sUpperCaseCategory ===
				'PROCESS INDEPENDENT CONFIGURATION') {
				return true;
			} else if (sUpperCaseAction === 'LOCALIZED SETTINGS (PLANT INPUT NOT REQUIRED)' && sUpperCaseCategory ===
				'PROCESS DEPENDENT CONFIGURATION') {
				return true;
			}

			return false;

		},

		_hightLightRow: function () {
			const aItem = this.getView().byId("detailTable").getItems();
			for (let oItem of aItem) {
				var oDomRef = oItem.getDomRef();
				if (!oDomRef) {
					continue;
				}

				if (oItem.getBindingContext(VIEW_MODEL)) { // This row has data, check parameter and comment
					var oData = oItem.getBindingContext(VIEW_MODEL).getObject();

					let bIsValid = this._checkRowIsValid(oData);
					if (bIsValid) {
						oDomRef.classList.add("setGreenColor");
					} else {
						oDomRef.classList.remove("setGreenColor");
					}
				} else { // No entry here, just a empty row
					oDomRef.classList.remove("setGreenColor");
				}
			}
		},
		_checkRowIsValid: function (oRowBindedData) {
			if (this.checkIfEnableKeyParam(oRowBindedData.Action, oRowBindedData.Category)) {
				if (oRowBindedData.Comments) {
					return true;
				} else {
					return false;
				}
			}
			return true;

		},
		_checkReleasebtn: function () { // Check saveDraft, release button
			var aNode = this._oViewModel.getProperty("/configurationNodes");
			var count = 0;
			if (!aNode.length) {
				this.getView().getModel("filterModel").setProperty("/enableReleased", false);
				return;
			}

			for (let oNode of aNode) {
				let bIsValid = this._checkRowIsValid(oNode);
				if (bIsValid) {
					count++;
				}
			}

			// Check Release Button
			if (aNode.length === count) {
				this.getModel("filterModel").setProperty("/enableReleased", true);
			} else {
				this.getModel("filterModel").setProperty("/enableReleased", false);
			}
		},

		/* =========================================================== */
		/* Data interaction                                            */
		/* =========================================================== */
		saveDraft: function (){
			let that = this;
			that.setGlobalBusy(true);
			that.updateODataModellWithNewStatus("DRAFT");

			if (!that._oODataModel.hasPendingChanges()){
				MessageBox.success("Save processes success");
				that.setGlobalBusy(false);
				return;
			}

			let aSavePromise = that.triggerSavePendingChange();
			return Promise.allSettled(aSavePromise).then((aResult) => {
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
				that.setGlobalBusy(false);
				that._oODataModel.resetChanges();
				return that.fillConfigurationTable();
			})
		},

		fillConfigurationTable: function () {
			var {
				template,
				templateref,
				mode,
				solmanidfrom,
				solmanidto,
			} = this._oViewModel.getProperty("/urlParams");
	
			// Call zreleaseSet first for cache data
			// Then call to get xRB4RxC_AssignProcessToActvt to get possible new data
			return this.getService().getAllReleaseDetail()
			.then(function (aData){
				return this.getService().getReleaseDetail(template, templateref, mode, solmanidfrom, solmanidto);
			}.bind(this))
			.then(function (aData) {
				let aConfigNode = this.mapper.joinedRecords2ConfigurationNodes.call(this, aData);
				this._oViewModel.setProperty("/configurationNodes", aConfigNode);
				sap.ui.getCore().getEventBus().publish("AssignConfig", "DetailUpdateSelectedImg",
					aConfigNode.map((oItem) => {
						return {
							imgPath: oItem.ImgPath,
							selected: true
						}
					})
				);

				return aConfigNode;
			}.bind(this));
		},

		triggerSavePendingChange: function (){
			let aSavePromise = [];
			let mPendingChange = this._oODataModel.getPendingChanges();
			for (let [sKey] of Object.entries(mPendingChange)){
				// Try to build payloed
				let oNewPayload = this._oODataModel.getProperty(`/${sKey}`);
				let sNewKey = this._getRecordKey(oNewPayload);


				if (!this._oODataModel.getContext("/" + sKey).created()){
					// If a record is changed, save it to backend
					// Key is changed, delete old record
					if (oNewPayload.deleteWithoutCreate){
						aSavePromise.push(this.getService().deleteReleaseDetail("/" + sKey));
					} else if (sKey != sNewKey && !oNewPayload.deleteWithoutCreate) {
						aSavePromise.push(this.getService().deleteReleaseDetail("/" + sKey));
						aSavePromise.push(this.getService().createReleaseDetail(oNewPayload));
					} else {
						aSavePromise.push(this.getService().createReleaseDetail(oNewPayload));
					}
				} else {
					// If new record is created, save it to backend
					aSavePromise.push(this.getService().createReleaseDetail(oNewPayload));
				}
			}

			return aSavePromise;
		},

		updateODataModellWithNewStatus: function (sStatus){
			let that = this;
			let aConfigurationNode = that._oViewModel.getProperty("/configurationNodes");
			let TO_SYNC_PROPS = ["Comments"];

			// Sync OdataModel with the data from view 
			aConfigurationNode.forEach((oNode) => {
				oNode.records.forEach((oRecord)=> {
					for (let sProp of TO_SYNC_PROPS){
						// setProperty not tracking if property data is changed
						if (that._oODataModel.getProperty(`${oRecord.sPath}/${sProp}`) !== oNode[sProp]){
							that._oODataModel.setProperty(`${oRecord.sPath}/${sProp}`, oNode[sProp]);
						}
					}
				})
			});

			// Check if all records status need to change
			// Check one sample, first entry which saved in backend
			let oSampleNode = aConfigurationNode.find((oNode) => !oNode.isDraft);
			if (oSampleNode){
				let sSampleKey = oSampleNode.records[0].sPath;
				let sSampleStatus = that._oODataModel.getProperty(`${sSampleKey}/Status`);
				if (sSampleStatus != sStatus){
					// Mark all entries with new status
					aConfigurationNode.forEach((oNode) => {
						oNode.records.forEach((oRecord) => {
							that._oODataModel.setProperty(`${oRecord.sPath}/Status`, sStatus);
						})
					})
				}
			}

			// Always update pending change with new status
			let mPendingChange = that._oODataModel.getPendingChanges();
			for (let [sKey] of Object.entries(mPendingChange)){
				// Update status to DRAFT
				that._oODataModel.setProperty(`/${sKey}/Status`, sStatus);
			}
		},

		mapper: {
			// Map xRB4RxC_AssignProcessToActvt record to zrelease record
			joinedRecord2ReleaseRecord: function(oRecord){
				return {
					Activity:  oRecord.activity,
					L3vOccId: this._oViewModel.getProperty("/targetProcessInfo/L3vOccId"),
					Client: "011",
					Component: oRecord.component,
					SubComponent: oRecord.sub_component,
					Template: this._oViewModel.getProperty("/targetProcessInfo/Template"),
					Solmanid: this._oViewModel.getProperty("/targetProcessInfo/SolmainId"),
					ViewNm: oRecord.view_nm,
					Keyparam: oRecord.keyparam,
					Keyvalues: oRecord.keyvalues,
					Rowno: oRecord.rowno,
					Category : oRecord.category,
				
	
					ImgPath : oRecord.img_path,
					Sapsystem : oRecord.sapsystem,
					Proresp : oRecord.proresp,
					Subprocess : oRecord.subprocess,
					Action : oRecord.action,
	
					Config : oRecord.config,
					Rules : oRecord.rules,
					Teamresp : oRecord.teamresp,
			
					Comments: oRecord.comments,				
					
				}
			},
			// Map multiple records to configuration nodes
			// Records which have the same img path with be in the same node
			// Return array of configuration nodes
			joinedRecords2ConfigurationNodes: function (aRecord){
				let mConfigNode = aRecord.reduce((mConfigNode, oRecord)=> {
					let sImgPath = oRecord.img_path;
					let oReleaseRecord = this.mapper.joinedRecord2ReleaseRecord.call(this, oRecord);
					let sReleaseRecordContextPath = this._getRecordKey(oReleaseRecord);
					let oReleaseRecordContext = null;

					// if data doesn't exist then this is a new record to zreleaseSet
					if (!this._oODataModel.getProperty(`/${sReleaseRecordContextPath}`)){
						oReleaseRecordContext = this._oODataModel.createEntry("zreleaseSet", {
							properties: oReleaseRecord
						})
					} else {
						// Must check before call getContext, getContext will return new object event the entry is not exists
						oReleaseRecordContext = this._oODataModel.getContext(`/${sReleaseRecordContextPath}`);
					}

					if (!mConfigNode[sImgPath]){
					
						mConfigNode[sImgPath] = {
							...oReleaseRecord,
							records : [oReleaseRecordContext]
						}
					} else {
						mConfigNode[sImgPath].records.push(oReleaseRecordContext);
					}
					return mConfigNode;
				}, {});
				return Object.entries(mConfigNode).map(([, value])=> value);
				
			},
			imgNode2ConfigurationNode: function (oImgNode){
				return {
				
					Category : oImgNode.Category,
					Component : oImgNode.Mod,
					SubComponent: oImgNode.ImgPath.split("->")[1].trim(),
	
					ImgPath : oImgNode.ImgPath,
					Sapsystem : oImgNode.Sapsystem,
					Proresp : oImgNode.Proresp,
					Subprocess : oImgNode.Subprocess,
					Action : oImgNode.Action,
	
					Config : oImgNode.Config,
					Rules : oImgNode.Rules,
					Teamresp : oImgNode.Teamresp,
					Activity : oImgNode.Activity,
					Comments: "",
	
					isDraft : true, //  Draft context created using odatamodel
					records : []
				};
			},
			configurationNode2BasicRecord: function (oConfigurationNode){
				let oRecord = {
					... oConfigurationNode,
					Client: "011",
					Template : this._oViewModel.getProperty("/targetProcessInfo/Template"),
					Solmanid : this._oViewModel.getProperty("/targetProcessInfo/SolmainId"),
					L3vOccId : this._oViewModel.getProperty("/targetProcessInfo/L3vOccId"),
					Keyparam : "",
					Keyvalues : "",
					Rowno: "",
					ViewNm: "",
					Status : ""
				};

				delete oRecord.records;
				delete oRecord.isDraft;

				return oRecord;
			}
		},
		configValueDialog: {
			onOpenConfigValueBtnPressed: function (oEvent){
				let oRow = oEvent.getSource().getParent();
				this.byId("detailTable").setSelectedItem(oRow);

				let that = this;
				let oView = that.getView();
				if (!that._oDialog) {
					that._oDialog = Fragment.load({
						id: oView.getId(),
						name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.ProcessConfigValueDialog",
						controller: that
					}).then(function (oDialog) {
						oView.addDependent(oDialog);
						return oDialog;
					});
				}

				that.setGlobalBusy(true);
				that._oDialog.then((oDialog) =>{
					oDialog.open();

					that._oDialogModel.setData({ views: [] })
					oDialog.setModel(that._oDialogModel, "dialogModel");
					
					// View data for review configuration screen
					that.configValueDialog.refreshReviewScreen.call(that);
					that.configValueDialog.refreshCopyScreen.call(that);
				})
				.finally(()=> {
					that.setGlobalBusy(false);
					that.byId("idConfigurationNavContainer").to(that.byId("idCopyConfigurationPage"));
					that.getModel(DISPLAY_MODEL).setProperty("/currentDialogPage", "idCopyConfigurationPage");
				})
			},

			onCreateNewEntry: function (oEvent){
				let that = this;
				// Open in edit mode
				// Create new record in current selected view only
				that.byId("idConfigurationNavContainer").to(that.byId("idReviewConfigurationPage"));
				that.getModel(DISPLAY_MODEL).setProperty("/currentDialogPage", "idReviewConfigurationPage");
				that.getModel(DISPLAY_MODEL).setProperty("/dialogPageMode", "edit");
				let oIconTabBar = that.byId("idIconTabBarReview");
				let sView = oIconTabBar.getSelectedKey();
				let oSelectedItem = oIconTabBar.getItems().find(function(item) {
					return item.getKey() === sView;
				});

				// Main screen update
				let oRow = this.byId("detailTable").getSelectedItem();
				let sRowBindingPath = oRow.getBindingContext(VIEW_MODEL).getPath();
				let aRecord = oRow.getBindingContext(VIEW_MODEL).getProperty("records");
				let aViewsRecord = aRecord.filter((oRecord)=> oRecord.getProperty("ViewNm") === sView);
				let sRow = (this._findMaxRowIndex(aViewsRecord) + 1).toString();
				let aNewRecord = oSelectedItem.getBindingContext("dialogModel").getProperty("fields")
				.map(({FieldNm})=>{
					// For each field of this view create new record
					let oData = this.mapper.configurationNode2BasicRecord.call(this, oRow.getBindingContext(VIEW_MODEL).getObject());
					oData.Keyparam = FieldNm;
					oData.ViewNm = sView;
					oData.Rowno = sRow;
					return oData;
				})
				.map((oData)=>{
					return this._oODataModel.createEntry("zreleaseSet", {
						properties: oData
					})
				});
				aRecord = aRecord.concat(aNewRecord);
				this._oViewModel.setProperty(`${sRowBindingPath}/records`, aRecord);

				// Update in dialog
				// Build new table data, trigger render
				let sPath = oSelectedItem.getBindingContext("dialogModel").getPath();
				let oModel = oSelectedItem.getBindingContext("dialogModel").getModel();
				let oView = oModel.getProperty(sPath);
				oView.tableData = that.configValueDialog.buildTableData.call(that, sView, aRecord, oView.fields);
				this.byId("idIconTabBarReview").getBinding("items").refresh(true);
			},

			onDeleteEntry: function (oEvent){
				let that = this;
				let oIconTabBar = that.byId("idIconTabBarReview")
				let sView = oIconTabBar.getSelectedKey();
				let oSelectedItem = oIconTabBar.getItems().find(function(item) {
					return item.getKey() === sView;
				});

				// Main screen update
				let oRow = this.byId("detailTable").getSelectedItem();
				let sRowBindingPath = oRow.getBindingContext(VIEW_MODEL).getPath();
				let aRecord = oRow.getBindingContext(VIEW_MODEL).getProperty("records");
				// Find all records need to delete
				let aRecordToDelete = oEvent.getSource().getParent().getCells().reduce(function (aRecordToDelete, oCell){
					let oRecord = oCell.getBindingContext();
					if (oRecord){
						aRecordToDelete.push(oRecord);
						// Remove these records in odata
						if (!this._oODataModel.getContext(oRecord.getPath()).created()) {
							this._oODataModel.setProperty(`${oRecord.getPath()}/deleteWithoutCreate`, true);
						} else {
							this._oODataModel.deleteCreatedEntry(oRecord);
						}
					}
					return aRecordToDelete;
				}.bind(this), []);
				aRecord = aRecord.filter((oRecord)=> !aRecordToDelete.includes(oRecord));
				this._oViewModel.setProperty(`${sRowBindingPath}/records`, aRecord);

				// Update in dialog
				// Build new table data, trigger render
				let sPath = oSelectedItem.getBindingContext("dialogModel").getPath();
				let oModel = oSelectedItem.getBindingContext("dialogModel").getModel();
				let oView = oModel.getProperty(sPath);
				oView.tableData = that.configValueDialog.buildTableData.call(that, sView, aRecord, oView.fields);
				this.byId("idIconTabBarReview").getBinding("items").refresh(true);
			
			},

			onReturnBtnPress: function (oEvent) {
				this.byId("configValueDialog").close();
			},

			onCopyAndSaveBtnPressed: function (oEvent){
				let that = this;
				let oRow = this.byId("detailTable").getSelectedItem();
				let oRowContext =  oRow.getBindingContext(VIEW_MODEL);
				let aAllRecord = oRowContext.getProperty("records"); // ALl data records of selected node

				that.byId("idIconTabBarCopy").getItems().forEach((oItem)=> {
					let sView = oItem.getKey();
					let oTable = oItem.getContent()[0].getContent()[0];
					let aSelectedContext = oTable.getSelectedContexts();

					// Find new row for new data
					// Find all record relate to specific view
					let aViewRecord = aAllRecord.filter((oRecord) => oRecord.getProperty("ViewNm") === sView);
					let iCurrentRow = that._findMaxRowIndex(aViewRecord);

					aSelectedContext.forEach((oContext) => {
						iCurrentRow += 1;
						let sRow = iCurrentRow.toString();
						Object.entries(oContext.getObject()).forEach(([sFieldNm, oFieldValue])=>{
							let {ViewNm, FieldNm, Value} = oFieldValue
							let oNewData = this.mapper.configurationNode2BasicRecord.call(this, oRow.getBindingContext(VIEW_MODEL).getObject());
							oNewData.ViewNm = ViewNm;
							oNewData.Keyparam = FieldNm;
							oNewData.Keyvalues = Value;
							oNewData.Rowno = sRow;
	
							// Create new record to add to next screen
							this._oODataModel.createEntry("zreleaseSet", {
								properties: oNewData
							})
						})
					}, []);
				})

				// Trigger save
				that.getModel(DISPLAY_MODEL).setProperty("/dialogBusy", true);
				that.saveDraft().finally(()=>{
					that.configValueDialog.refreshReviewScreen.call(that);
					that.byId("idConfigurationNavContainer").to(that.byId("idReviewConfigurationPage"));
					that.getModel(DISPLAY_MODEL).setProperty("/currentDialogPage", "idReviewConfigurationPage");
					that.getModel(DISPLAY_MODEL).setProperty("/dialogPageMode", "view");
					that.getModel(DISPLAY_MODEL).setProperty("/dialogBusy", false);
				})
			},

			onSaveBtnPressed: function (oEvent){
				let that = this;
				that.getModel(DISPLAY_MODEL).setProperty("/dialogBusy", true);
				that.saveDraft().then(() => {
					return that.configValueDialog.refreshReviewScreen.call(that);
				})
				.finally(()=>{
					that.getModel(DISPLAY_MODEL).setProperty("/dialogBusy", false);
				})
				
			},

			onClearFilterBtnPressed: function (oEvent){
				this._oDialogModel.setProperty("/selectedRefPlant", null);
				this._oDialogModel.setProperty("/selectedRefWarehouse", null);
				this.configValueDialog.refreshCopyScreen.call(this);
			},

			refreshCopyScreen: function (){
				let that = this;
				let sActivity = that.byId("detailTable").getSelectedItem().getBindingContext(VIEW_MODEL).getProperty("Activity");
				that.getService().getFieldClassify(sActivity)
				.then((aField)=>{
					let aView = that.configValueDialog.buildCopyScreenConfigListData(aField);
					let aBuildTableData = aView.map((oView) => {
						return that.getService().getFieldVal(sActivity, oView.ViewNm).then((aFieldValue) => {
							// Apply filter
							let sRefPlant = this._oDialogModel.getProperty("/selectedRefPlant");
							let sRefWarehouse = this._oDialogModel.getProperty("/selectedRefWarehouse");
							aFieldValue = aFieldValue.filter((oField) => {
								let bIsValid = true;
								if (sRefPlant) {
									bIsValid &= (oField.Refplant === sRefPlant);
								}
								if (sRefWarehouse){
									bIsValid &= (oField.Refwh === sRefWarehouse);
								}

								return bIsValid;
							})

							// Build table data from view's records
							// Table data sample [{keyparam1 : "odataModelContext"}]
							let iNumberOfRow = 0;
							aFieldValue.forEach((oFieldValue) => iNumberOfRow = Math.max(iNumberOfRow, parseInt(oFieldValue.RowNm || "0")));
							let aTableData = Array(iNumberOfRow).fill().map(() => ({}));
							// Init default field value
							for (let iRow = 0; iRow < iNumberOfRow; iRow ++){
								for (let oField of oView.fields){
									aTableData[iRow][oField.FieldNm] = {
										FieldNm: oField.FieldNm,
										Value: "",
										ViewNm: oView.ViewNm
									}
								}
							}

							for (let oFieldValue of aFieldValue){
								let  {RowNm, FieldNm} = oFieldValue;
								let iRow = parseInt( RowNm || "1") - 1;
								aTableData[iRow][FieldNm] = oFieldValue;
							}
							
							oView.tableData = aTableData;
							return oView;
						});
					});

					return Promise.all(aBuildTableData);
				})
				.then((aView) => {
					that._oDialogModel.setProperty("/copyViews", aView);
				})
			},

			refreshReviewScreen: function (){
				let that = this;
				let oRow = this.byId("detailTable").getSelectedItem();
				let oRowContext =  oRow.getBindingContext(VIEW_MODEL);
				let sActivity = oRowContext.getProperty("Activity");
				let aRecord = oRowContext.getProperty("records");

				that.getService().getFieldClassify(sActivity).then((aField)=>{
					let aView = that.configValueDialog.buildReviewScreenConfigListData.call(that, aField, aRecord);
					that._oDialogModel.setProperty("/views", aView);

					// Get field values
					let sActivity = that.byId("detailTable").getSelectedItem().getBindingContext(VIEW_MODEL).getProperty("Activity");
					aView.forEach(({ViewNm}, iIndex) => {
						that.getService().getFieldVal(sActivity, ViewNm).then((aFieldValue) => {
							let mFieldValue = aFieldValue.reduce((mSum, oFieldValue)=>{
								let sFieldNm = oFieldValue.FieldNm;
								mSum[sFieldNm] = mSum[sFieldNm] || [];
								mSum[sFieldNm].push(oFieldValue);

								return mSum;
							}, {});

							for(let [sFieldNm, oFieldValue] of Object.entries(mFieldValue)){
								that._oDialogModel.setProperty(`/views/${iIndex}/fieldValues/${sFieldNm}`, oFieldValue);
							}
						})
					})
				

					return aView;
				})
			},

			buildCopyScreenConfigListData: function(aField){
				let that = this;
				// Categorize fields by viewname
				let mView = aField.reduce((mView, oField)=> {
					let sViewName = oField["ViewNm"];
					mView[sViewName] = mView[sViewName] || {
						ViewNm: sViewName,
						Viewtext: oField.Viewtext,
						fields: [],
						fieldValues: {},
						tableData: []
					};

					mView[sViewName].fields.push(oField);
					mView[sViewName].fieldValues[oField.FieldNm] = [];
					return mView;
				}, {});

				// Convert to array
				return Object.entries(mView).map(([sViewName, oView])=> {
					return oView;
				});
			},

			

			buildReviewScreenConfigListData: function (aField, aRecord){
				let that = this;
				// Categorize fields by viewname
				let mView = aField.reduce((mView, oField)=> {
					let sViewName = oField["ViewNm"];
					mView[sViewName] = mView[sViewName] || {
						ViewNm: sViewName,
						Viewtext: oField.Viewtext,
						fields: [],
						fieldValues: {},
						tableData: []
					};

					mView[sViewName].fields.push(oField);
					mView[sViewName].fieldValues[oField.FieldNm] = [];
					return mView;
				}, {});

				// Convert to array
				return Object.entries(mView).map(([sViewName, oView])=> {
					oView.tableData = that.configValueDialog.buildTableData.call(that, sViewName, aRecord, oView.fields);
					return oView;
				});
			},

			// First argument is all records of a mainscreen row
			// Build table data from records for each view
			buildTableData: function (sView, aRecord, aField){
				// Currently zrelease don't have viewname property
				// Try work around for now
				let aViewsRecord = aRecord.filter((oRecord) => sView == oRecord.getProperty("ViewNm"));
				
				// Build table data from view's records
				// Table data sample [{keyparam1 : "odataModelContext"}]
				let iNumberOfRow = this._findMaxRowIndex(aViewsRecord);
				let aTableData = Array(iNumberOfRow).fill().map(() => ({}));
				for (let oRecord of aViewsRecord){
					let sKeyparam = oRecord.getProperty("Keyparam");
					// Find the suitable row for this keyparam
					// The suitable row should not have the keyparam
					let iRow = parseInt( oRecord.getProperty("Rowno") || "1") - 1;
					aTableData[iRow][sKeyparam] = oRecord;
				}
				return aTableData;
			},

			tableBarRenderer: function (sId, oContext){
				let aField = oContext.getProperty("fields");
				let aTableData = oContext.getProperty("tableData");
				let oTable = new sap.m.Table({
					sticky: [sap.m.Sticky.ColumnHeaders],
					columns:[
						new sap.m.Column({
							width: "4em",
							header: new sap.m.Text({
								text: ""
							})
						}),
						aField.map((oField) => {
							return new sap.m.Column({
								width: "12em",
								header: new sap.m.Text({
									text: oField.FieldTxt
								})
							}) 
						})
					],
					items: aTableData.map((oData) => {
						return new sap.m.ColumnListItem({
							cells: [
								new sap.m.Button({
									icon: "sap-icon://delete",
									press: this.configValueDialog.onDeleteEntry.bind(this),
									enabled: "{= ${filterModel>/currentDialogPage} === 'idReviewConfigurationPage' && ${filterModel>/dialogPageMode} === 'edit'}"
								}),
								aField.map((oField) => {
									let sFieldName = oField.FieldNm;
									let oRecord = oData[sFieldName];
									if (oRecord){
										let oControl = new sap.m.ComboBox({
											selectedKey: "{Keyvalues}",
											items: {
												path: `dialogModel>fieldValues/${sFieldName}`,
												template: new sap.ui.core.Item({
													key: "{dialogModel>Value}",
													text: "{dialogModel>Value}"
												})
											},
											enabled: "{= ${filterModel>/currentDialogPage} === 'idReviewConfigurationPage' && ${filterModel>/dialogPageMode} === 'edit'}"
										});
										oControl.setModel(oRecord.getModel());
										oControl.bindElement(oRecord.getPath());

										return oControl;
									} else {
										return new sap.m.Text();
									}
								})
							]
						})
					})
				})
				return new sap.m.IconTabFilter({
					text:"{dialogModel>Viewtext}",
					key:"{dialogModel>ViewNm}",
					content: new sap.m.ScrollContainer({
						width: "100%",
						height: "100%",
						vertical: true,
						content: oTable
					})
				})
			},

			copyViewConfigListRenderer: function (sId, oContext){
				let aField = oContext.getProperty("fields");
				let aTableData = oContext.getProperty("tableData");
				let oTable = new sap.m.Table({
					mode: sap.m.ListMode.MultiSelect,
					sticky: [sap.m.Sticky.ColumnHeaders],
					columns:[
						aField.map((oField) => {
							return new sap.m.Column({
								width: "12em",
								header: new sap.m.Text({
									text: oField.FieldTxt
								})
							}) 
						})
					],
					items: {
						path: "dialogModel>tableData",
						template: new sap.m.ColumnListItem({
							cells: [
								aField.map(({FieldNm}) => {
									let oControl = new sap.m.Text({
										text: `{dialogModel>${FieldNm}/Value}`
									});

									return oControl;
								})
							]
						})
					}
				})
				return new sap.m.IconTabFilter({
					text:"{dialogModel>Viewtext}",
					key:"{dialogModel>ViewNm}",
					content: new sap.m.ScrollContainer({
						width: "100%",
						height: "100%",
						vertical: true,
						content: oTable
					})
				})
			}
		},

		_findMaxRowIndex: function (aRecord){
			let iMaxRowIndex = 0;
			aRecord.forEach((oRecord) => iMaxRowIndex = Math.max(iMaxRowIndex, parseInt(oRecord.getObject().Rowno || "0")));
			return iMaxRowIndex;
		},
		_deleteRow: function (oRow) {
			let that = this;
			let oDeleteNode = oRow.getBindingContext(VIEW_MODEL).getObject();
			that.setBusy(true);
			if (!oDeleteNode.isDraft) {
				// Build new delete payload
				Promise.all(oDeleteNode.records.map((oRecord)=> {
					that.getService().deleteReleaseDetail(oRecord.getPath());
				})).then(
					function (oData) {
						that.setBusy(false);
						let aConfigurationNode = that._oViewModel.getProperty("/configurationNodes");
						aConfigurationNode = aConfigurationNode.filter(oNode => oDeleteNode !== oNode);
		
						that._oViewModel.setProperty("/configurationNodes", aConfigurationNode);
		
						sap.ui.getCore().getEventBus().publish("AssignConfig", "DetailUpdateSelectedImg", [{
							imgPath: oDeleteNode.ImgPath,
							selected: false
						}]);
						sap.m.MessageBox.success("Records Deleted Successfully!", {
							icon: sap.m.MessageBox.Icon.SUCCESS,
							title: "Success",
							initialFocus: null
						});

						// Refresh
						that._oODataModel.resetChanges();
						that.fillConfigurationTable();
					},
					function () {
						that.setBusy(false);
						sap.m.MessageBox.error("Error while deleting item !", {
							icon: sap.m.MessageBox.Icon.ERROR,
							title: "Error",
							initialFocus: null
						});
					}.bind(this)
				);
			} else {
				that.setBusy(false);
				let aConfigurationNode = that._oViewModel.getProperty("/configurationNodes");
				aConfigurationNode = aConfigurationNode.filter(oNode => oDeleteNode !== oNode);

				that._oViewModel.setProperty("/configurationNodes", aConfigurationNode);

				sap.ui.getCore().getEventBus().publish("AssignConfig", "DetailUpdateSelectedImg", [{
					imgPath: oDeleteNode.ImgPath,
					selected: false
				}]);
				sap.m.MessageBox.success("Records Deleted Successfully!", {
					icon: sap.m.MessageBox.Icon.SUCCESS,
					title: "Success",
					initialFocus: null
				});
			}
		},

		_getRecordKey: function (oData){
			return this._oODataModel.createKey("zreleaseSet", oData);
		},
		
	});
});